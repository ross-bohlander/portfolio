with source as (

    select * from {{ source('openaq', 'openaq_extract') }}

),

renamed as (

    select
        sensor as parameter,
        -- Explicitly to UTC: a bare ::timestamp converts to the machine's local zone.
        datetime_from::timestamptz at time zone 'UTC' as period_start_utc,
        datetime_to::timestamptz at time zone 'UTC' as period_end_utc,
        -- OpenAQ reports no2/so2 in ppm; the AQI breakpoints for these two are in ppb (EPA Table 6).
        case when sensor in ('no2', 'so2') then value * 1000 else value end as value
    from source

)

select * from renamed
